import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDirectory = path.join(__dirname, 'data');
const dataFile = path.join(dataDirectory, 'todos.json');
const port = Number(process.env.PORT || 3001);

async function ensureDataFile() {
  await mkdir(dataDirectory, { recursive: true });

  try {
    await readFile(dataFile, 'utf8');
  } catch {
    await writeFile(dataFile, '[]', 'utf8');
  }
}

async function readTodos() {
  await ensureDataFile();

  try {
    const rawValue = await readFile(dataFile, 'utf8');
    const parsedValue = JSON.parse(rawValue);
    return Array.isArray(parsedValue) ? parsedValue : [];
  } catch {
    return [];
  }
}

async function writeTodos(todos) {
  await ensureDataFile();
  await writeFile(dataFile, JSON.stringify(todos, null, 2), 'utf8');
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  response.end(JSON.stringify(payload));
}

function notFound(response) {
  sendJson(response, 404, { error: 'Not found' });
}

function parseBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';

    request.on('data', (chunk) => {
      body += chunk;
    });

    request.on('end', () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });

    request.on('error', reject);
  });
}

const server = createServer(async (request, response) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host}`);
  const { pathname } = requestUrl;

  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    response.end();
    return;
  }

  try {
    if (request.method === 'GET' && pathname === '/api/todos') {
      const todos = await readTodos();
      sendJson(response, 200, todos);
      return;
    }

    if (request.method === 'POST' && pathname === '/api/todos') {
      const body = await parseBody(request);
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      const dueDate = typeof body.dueDate === 'string' ? body.dueDate : '';

      if (!text) {
        sendJson(response, 400, { error: 'Todo text is required.' });
        return;
      }

      const todos = await readTodos();
      const newTodo = {
        id: randomUUID(),
        text,
        dueDate,
        completed: false,
      };

      const nextTodos = [newTodo, ...todos];
      await writeTodos(nextTodos);
      sendJson(response, 201, newTodo);
      return;
    }

    if (request.method === 'PATCH' && pathname.startsWith('/api/todos/')) {
      const todoId = pathname.replace('/api/todos/', '');
      const body = await parseBody(request);
      const todos = await readTodos();
      const todo = todos.find((item) => item.id === todoId);

      if (!todo) {
        notFound(response);
        return;
      }

      if (typeof body.completed === 'boolean') {
        todo.completed = body.completed;
      }

      await writeTodos(todos);
      sendJson(response, 200, todo);
      return;
    }

    if (request.method === 'DELETE' && pathname.startsWith('/api/todos/')) {
      const todoId = pathname.replace('/api/todos/', '');
      const todos = await readTodos();
      const nextTodos = todos.filter((item) => item.id !== todoId);

      if (nextTodos.length === todos.length) {
        notFound(response);
        return;
      }

      await writeTodos(nextTodos);
      response.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
      });
      response.end();
      return;
    }

    notFound(response);
  } catch (error) {
    sendJson(response, 500, {
      error: 'Something went wrong while processing the request.',
      details: error.message,
    });
  }
});

server.listen(port, () => {
  console.log(`Todo API running at http://localhost:${port}`);
});
