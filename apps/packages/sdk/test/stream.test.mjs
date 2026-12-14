import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChatOmniaClient, ChatOmniaError } from '../dist/client/index.js';

const request = {
  request_id: 'request-1',
  message_id: 'message-1',
  message: 'Oi',
  origin: 'host',
};
const config = {
  language: 'pt-BR',
  tone: 'neutral',
  response_length: 'standard',
};

function streamResponse(events) {
  const body = events
    .map(
      ({ event, data }) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`,
    )
    .join('');
  return new Response(body, {
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
  });
}

test('opens, posts, consumes correlated events progressively, and deletes the SSE connection', async () => {
  const calls = [];
  const events = [
    {
      event: 'connection.opened',
      data: { connectionId: 'sse-1', requestId: 'request-1' },
    },
    {
      event: 'message.started',
      data: {
        request_id: 'request-1',
        conversation_id: 'conversation-1',
        message_id: 'message-1',
        state: 'streaming',
      },
    },
    {
      event: 'message.delta',
      data: {
        request_id: 'request-1',
        conversation_id: 'conversation-1',
        message_id: 'message-1',
        delta: 'Olá',
      },
    },
    {
      event: 'message.delta',
      data: {
        request_id: 'request-1',
        conversation_id: 'conversation-1',
        message_id: 'message-1',
        delta: '!',
      },
    },
    {
      event: 'message.completed',
      data: {
        request_id: 'request-1',
        conversation_id: 'conversation-1',
        message_id: 'message-1',
        state: 'success',
        suggestions: [],
        config,
      },
    },
  ];
  const client = new ChatOmniaClient({
    baseUrl: 'https://api.example.test',
    fetch: async (url, init) => {
      calls.push({ url, init });
      if (init.method === 'POST') {
        return new Response(
          JSON.stringify({
            success: true,
            data: { connectionId: 'sse-1', request_id: 'request-1' },
          }),
          { status: 202 },
        );
      }
      if (init.method === 'DELETE')
        return new Response(
          JSON.stringify({ success: true, data: { connectionId: 'sse-1' } }),
        );
      return streamResponse(events);
    },
  });
  const received = [];
  const result = await client.streamMessage(request, {
    onEvent: (event) => received.push(event.event),
  });
  assert.equal(result.ai_response, 'Olá!');
  assert.equal(result.state, 'success');
  assert.deepEqual(received, [
    'message.started',
    'message.delta',
    'message.delta',
    'message.completed',
  ]);
  assert.match(calls[0].url, /\/api\/chat\/stream$/);
  assert.equal(calls[0].init.headers.get('Accept'), 'text/event-stream');
  assert.match(calls[1].url, /\/api\/chat\/stream\/sse-1\/message$/);
  assert.equal(calls[1].init.method, 'POST');
  assert.deepEqual(JSON.parse(calls[1].init.body), request);
  assert.match(calls[2].url, /\/api\/chat\/stream\/sse-1$/);
  assert.equal(calls[2].init.method, 'DELETE');
});

test('rejects malformed, miscorrelated and terminal error events while cleaning up', async (t) => {
  for (const [name, terminal] of [
    ['malformed JSON', 'event: message.started\ndata: {bad}\n\n'],
    [
      'correlation mismatch',
      `event: message.started\ndata: ${JSON.stringify({ request_id: 'other', conversation_id: 'c-1', message_id: 'm-1', state: 'streaming' })}\n\n`,
    ],
    [
      'invalid completion shape',
      `event: message.started\ndata: ${JSON.stringify({ request_id: 'request-1', conversation_id: 'c-1', message_id: 'm-1', state: 'streaming' })}\n\nevent: message.completed\ndata: ${JSON.stringify({ request_id: 'request-1', conversation_id: 'c-1', message_id: 'm-1', state: 'success', suggestions: [], config: {} })}\n\n`,
    ],
    [
      'terminal backend error',
      `event: message.started\ndata: ${JSON.stringify({ request_id: 'request-1', conversation_id: 'c-1', message_id: 'm-1', state: 'streaming' })}\n\nevent: message.error\ndata: ${JSON.stringify({ request_id: 'request-1', conversation_id: 'c-1', message_id: 'm-1', state: 'error', error: 'falhou' })}\n\n`,
    ],
  ]) {
    await t.test(name, async () => {
      let deleted = false;
      const received = [];
      const client = new ChatOmniaClient({
        baseUrl: 'https://api.example.test',
        fetch: async (_url, init) => {
          if (init.method === 'POST')
            return new Response(
              JSON.stringify({
                success: true,
                data: { connectionId: 'sse-1', request_id: 'request-1' },
              }),
              { status: 202 },
            );
          if (init.method === 'DELETE') {
            deleted = true;
            return new Response('{}');
          }
          const prefix =
            'event: connection.opened\ndata: {"connectionId":"sse-1"}\n\n';
          const suffix = typeof terminal === 'string' ? terminal : '';
          return new Response(prefix + suffix, {
            headers: { 'Content-Type': 'text/event-stream' },
          });
        },
      });
      await assert.rejects(
        client.streamMessage(request, {
          onEvent: (event) => received.push(event.event),
        }),
        ChatOmniaError,
      );
      assert.equal(deleted, true);
      if (name === 'terminal backend error') {
        assert.deepEqual(received, ['message.started', 'message.error']);
      }
    });
  }
});

test('propagates AbortSignal through SSE requests and closes the connection after cancellation', async () => {
  const controller = new AbortController();
  let deleted = false;
  const client = new ChatOmniaClient({
    baseUrl: 'https://api.example.test',
    fetch: async (url, init) => {
      if (init.method === 'DELETE') {
        deleted = true;
        return new Response('{}');
      }
      assert.equal(init.signal, controller.signal);
      if (init.method === 'POST') {
        controller.abort();
        return new Response(
          JSON.stringify({
            success: true,
            data: { connectionId: 'sse-1', request_id: 'request-1' },
          }),
          { status: 202 },
        );
      }
      return streamResponse([
        { event: 'connection.opened', data: { connectionId: 'sse-1' } },
      ]);
    },
  });
  await assert.rejects(
    client.streamMessage(request, { signal: controller.signal }),
    { code: 'CANCELED' },
  );
  assert.equal(deleted, true);
});
