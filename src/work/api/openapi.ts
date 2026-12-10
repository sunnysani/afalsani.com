import { API_DOCS_URL, API_URL, LINK_TYPES, STATUSES, TIME_ZONE } from '../constants'

/**
 * The OpenAPI description of the tasks API. This is the single source for the
 * published openapi.json and for the readable docs page built from it, and it
 * takes its enums from the same constants the API validates against.
 */

const GROUPS = ['overdue', 'today', 'tomorrow', 'week', 'later', 'none', 'done']

const exampleTask = {
  id: 'kQ3vXh2mA9LrT0bYcE7d',
  title: 'Ship checkout redesign',
  notes: 'Waiting on design sign-off.',
  status: 'In progress',
  group: 'tomorrow',
  nearestDeadline: { date: '2026-12-11', label: 'Code freeze', daysFromToday: 1, relative: 'tomorrow' },
  deadlines: [
    { label: 'Code freeze', date: '2026-12-11' },
    { label: 'Launch', date: '2026-12-18' },
  ],
  links: [
    { type: 'Jira', label: 'SPCK-4821', url: 'https://jira.example.com/browse/SPCK-4821' },
    { type: 'MR', label: '!731', url: 'https://gitlab.example.com/shop/checkout/-/merge_requests/731' },
  ],
  createdAt: '2026-12-08T02:14:09.120Z',
  updatedAt: '2026-12-10T10:53:30.355Z',
  completedAt: null,
}

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` })
const json = (schema: object, example?: unknown) => ({
  'application/json': { schema, ...(example === undefined ? {} : { example }) },
})
const error = (description: string, code: string, message: string) => ({
  description,
  content: json(ref('Error'), { error: { code, message } }),
})

// Responses and the example task that many operations share are defined once
// under `components` and referenced, which keeps the document short to read.
const unauthorized = { $ref: '#/components/responses/Unauthorized' }
const tooMany = { $ref: '#/components/responses/TooManyAttempts' }
const missing = { $ref: '#/components/responses/NotFound' }
const invalid = (message: string) =>
  error('The request was not understood. The message says what to fix.', 'invalid_request', message)
const taskResponse = (description: string) => ({
  description,
  content: {
    'application/json': {
      schema: ref('Task'),
      examples: { task: { $ref: '#/components/examples/Task' } },
    },
  },
})

const idParameter = {
  name: 'id',
  in: 'path',
  required: true,
  description: 'The task id, as returned in the `id` field of a task.',
  schema: { type: 'string' },
  example: exampleTask.id,
}

export const openapi = {
  openapi: '3.1.0',
  info: {
    title: 'Work tasks API',
    version: '1.0.0',
    summary: 'Read and edit the tasks shown on afalsani.com/work.',
    description: [
      'A small JSON API over one person\'s task list. It is the same data as the page at https://afalsani.com/work, so a change made here appears there at once, and the other way round.',
      '',
      '**Authentication.** Every `/tasks` request must carry the owner\'s password in an `X-Password` header. There are no tokens, sessions or sign-up.',
      '',
      '**Tasks.** A task has a `title`, optional plain-text `notes`, a `status`, any number of `deadlines` (a calendar date with an optional label) and any number of `links` (a URL with a type and an optional label).',
      '',
      `**Dates.** Deadlines are calendar days written \`YYYY-MM-DD\`. "Today" is always the current day in ${TIME_ZONE}, whatever the caller's time zone, and every list response says which day that is. Timestamps (\`createdAt\`, \`updatedAt\`, \`completedAt\`) are ISO 8601 in UTC and are set by the server.`,
      '',
      '**Groups.** Each task is filed under one `group`, by its nearest deadline: `overdue`, `today`, `tomorrow`, `week` (later this week, through Sunday), `later`, `none` (no deadline) or `done`. The nearest deadline is the next one still ahead (today counts); a task is `overdue` only when all of its deadlines have passed. A task whose status is `Done` is always in `done`.',
      '',
      '**Editing.** `PATCH` changes only the fields you send. `deadlines` and `links` are replaced as whole lists, so to change or remove one item send the full list you want; to just add one item use the `POST .../deadlines` and `POST .../links` endpoints instead. Setting `status` to `Done` completes a task; setting it to anything else reopens it.',
      '',
      '**Errors.** Failures return JSON of the form `{"error": {"code": "...", "message": "..."}}` with a matching HTTP status. The message of a 400 names the field or parameter that was wrong and the values that are allowed.',
    ].join('\n'),
  },
  externalDocs: { description: 'Readable version of this document', url: API_DOCS_URL },
  servers: [{ url: API_URL }],
  security: [{ password: [] }],
  tags: [{ name: 'Tasks' }],
  paths: {
    '/tasks': {
      get: {
        tags: ['Tasks'],
        operationId: 'listTasks',
        summary: 'List tasks',
        description:
          'Returns every task, or only those matching the filters. Filters combine with AND. Results come in the order the page shows them: by group (overdue first, done last), then soonest deadline first.',
        parameters: [
          {
            name: 'status',
            in: 'query',
            description: 'Keep tasks with this status. Give several separated by commas to match any of them.',
            schema: { type: 'string' },
            examples: {
              one: { summary: 'One status', value: 'Blocked' },
              several: { summary: 'Any of several', value: 'In progress,In review' },
            },
          },
          {
            name: 'open',
            in: 'query',
            description: '`true` keeps tasks that are not Done; `false` keeps only Done tasks.',
            schema: { type: 'boolean' },
          },
          {
            name: 'group',
            in: 'query',
            description: `Keep tasks filed under this group (see Groups above). Give several separated by commas. One of: ${GROUPS.join(', ')}.`,
            schema: { type: 'string' },
            examples: {
              urgent: { summary: 'Overdue or due today', value: 'overdue,today' },
              unscheduled: { summary: 'No deadline', value: 'none' },
            },
          },
          {
            name: 'due_from',
            in: 'query',
            description: 'Keep tasks that have a deadline on or after this day.',
            schema: { type: 'string', format: 'date' },
            example: '2026-12-10',
          },
          {
            name: 'due_to',
            in: 'query',
            description:
              'Keep tasks that have a deadline on or before this day. With `due_from`, the same deadline must fall inside the range.',
            schema: { type: 'string', format: 'date' },
            example: '2026-12-17',
          },
          {
            name: 'q',
            in: 'query',
            description: 'Keep tasks whose title or notes contain this text, ignoring case.',
            schema: { type: 'string' },
            example: 'checkout',
          },
        ],
        responses: {
          '200': {
            description: 'The matching tasks.',
            content: json(ref('TaskList'), {
              today: '2026-12-10',
              timeZone: TIME_ZONE,
              count: 1,
              tasks: [exampleTask],
            }),
          },
          '400': invalid('Unknown query parameter "state". Allowed: status, open, group, due_from, due_to, q.'),
          '401': unauthorized,
          '429': tooMany,
        },
      },
      post: {
        tags: ['Tasks'],
        operationId: 'createTask',
        summary: 'Create a task',
        description: 'Only `title` is required. A new task starts as `To do` with no deadlines or links unless you send them.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: ref('NewTask'),
              examples: {
                minimal: { summary: 'Just a title', value: { title: 'Review notification PRD' } },
                full: {
                  summary: 'With a deadline and a link',
                  value: {
                    title: 'Ship checkout redesign',
                    notes: 'Waiting on design sign-off.',
                    status: 'In progress',
                    deadlines: [{ date: '2026-12-11', label: 'Code freeze' }],
                    links: [{ url: 'https://jira.example.com/browse/SPCK-4821' }],
                  },
                },
              },
            },
          },
        },
        responses: {
          '201': taskResponse('The task that was created.'),
          '400': invalid('"title" is required.'),
          '401': unauthorized,
          '429': tooMany,
        },
      },
    },
    '/tasks/{id}': {
      parameters: [idParameter],
      get: {
        tags: ['Tasks'],
        operationId: 'getTask',
        summary: 'Get one task',
        responses: { '200': taskResponse('The task.'), '401': unauthorized, '404': missing, '429': tooMany },
      },
      patch: {
        tags: ['Tasks'],
        operationId: 'updateTask',
        summary: 'Edit a task',
        description:
          'Changes only the fields present in the body; everything else is left as it is. Send at least one field. `deadlines` and `links`, when sent, replace the whole list.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: ref('TaskChanges'),
              examples: {
                complete: { summary: 'Mark as done', value: { status: 'Done' } },
                reopen: { summary: 'Reopen', value: { status: 'In progress' } },
                rename: { summary: 'Rename and add notes', value: { title: 'Ship checkout v2', notes: 'Scope cut to web only.' } },
                reschedule: {
                  summary: 'Replace the deadlines',
                  value: { deadlines: [{ date: '2026-12-15', label: 'Code freeze' }] },
                },
                clearLinks: { summary: 'Remove all links', value: { links: [] } },
              },
            },
          },
        },
        responses: {
          '200': taskResponse('The task after the change.'),
          '400': invalid('"status" must be one of: To do, In progress, In review, Blocked, Done.'),
          '401': unauthorized,
          '404': missing,
          '409': error(
            'The task was being edited elsewhere at the same moment, several times in a row. Retry.',
            'conflict',
            'The task kept changing. Try again.',
          ),
          '429': tooMany,
        },
      },
      delete: {
        tags: ['Tasks'],
        operationId: 'deleteTask',
        summary: 'Delete a task',
        description: 'Permanent; there is no undo. To keep a finished task, set its status to `Done` instead.',
        responses: {
          '204': { description: 'Deleted. The response has no body.' },
          '401': unauthorized,
          '404': missing,
          '429': tooMany,
        },
      },
    },
    '/tasks/{id}/deadlines': {
      parameters: [idParameter],
      post: {
        tags: ['Tasks'],
        operationId: 'addDeadline',
        summary: 'Add a deadline to a task',
        description: 'Appends one deadline and keeps the existing ones.',
        requestBody: {
          required: true,
          content: json(ref('NewDeadline'), { date: '2026-12-18', label: 'Launch' }),
        },
        responses: {
          '201': taskResponse('The task with the new deadline.'),
          '400': invalid('A deadline needs a "date" in YYYY-MM-DD form.'),
          '401': unauthorized,
          '404': missing,
          '429': tooMany,
        },
      },
    },
    '/tasks/{id}/links': {
      parameters: [idParameter],
      post: {
        tags: ['Tasks'],
        operationId: 'addLink',
        summary: 'Add a link to a task',
        description:
          'Appends one link and keeps the existing ones. If `type` is left out it is guessed from the address: a host containing "jira" is `Jira`, "confluence" or docs.google.com is `Doc`, "git" is `MR`, "figma" is `Figma`, anything else `Other`. If `label` is left out, a Jira key or merge request number in the address is used when there is one.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: ref('NewLink'),
              examples: {
                guessed: {
                  summary: 'Type and label guessed',
                  value: { url: 'https://gitlab.example.com/shop/checkout/-/merge_requests/731' },
                },
                explicit: {
                  summary: 'Type and label given',
                  value: { url: 'https://example.com/spec', type: 'PRD', label: 'Checkout PRD' },
                },
              },
            },
          },
        },
        responses: {
          '201': taskResponse('The task with the new link.'),
          '400': invalid('A link needs a "url" that is an http(s) address.'),
          '401': unauthorized,
          '404': missing,
          '429': tooMany,
        },
      },
    },
  },
  components: {
    securitySchemes: {
      password: {
        type: 'apiKey',
        in: 'header',
        name: 'X-Password',
        description: "The owner's password, sent as-is on every request. Only ever send it over HTTPS to this API.",
      },
    },
    responses: {
      Unauthorized: error('The X-Password header is missing or wrong.', 'unauthorized', 'Wrong password.'),
      TooManyAttempts: error(
        'Too many wrong passwords recently. Wait a few minutes.',
        'too_many_attempts',
        'Too many wrong passwords. Try again later.',
      ),
      NotFound: error('There is no task with that id.', 'not_found', 'No task with that id.'),
    },
    examples: {
      Task: { summary: 'A task', value: exampleTask },
    },
    schemas: {
      Status: {
        type: 'string',
        enum: [...STATUSES],
        description: 'Where the task stands. `Done` means completed; every other value is open.',
      },
      Deadline: {
        type: 'object',
        required: ['label', 'date'],
        properties: {
          label: { type: 'string', description: 'What is due, e.g. "Code freeze". May be empty.' },
          date: { type: 'string', format: 'date', description: 'The calendar day, YYYY-MM-DD.' },
        },
      },
      NewDeadline: {
        type: 'object',
        required: ['date'],
        additionalProperties: false,
        properties: {
          date: { type: 'string', format: 'date', description: 'The calendar day, YYYY-MM-DD.' },
          label: { type: 'string', maxLength: 200, description: 'What is due. Optional.' },
        },
      },
      LinkType: { type: 'string', enum: [...LINK_TYPES], description: 'What kind of thing the link points to.' },
      Link: {
        type: 'object',
        required: ['type', 'label', 'url'],
        properties: {
          type: ref('LinkType'),
          label: { type: 'string', description: 'Short name shown for the link. May be empty.' },
          url: { type: 'string', format: 'uri' },
        },
      },
      NewLink: {
        type: 'object',
        required: ['url'],
        additionalProperties: false,
        properties: {
          url: {
            type: 'string',
            description: 'An http or https address. "https://" is added if the scheme is left out.',
          },
          type: { ...ref('LinkType'), description: 'Optional; guessed from the address if left out.' },
          label: { type: 'string', maxLength: 200, description: 'Optional; guessed from the address where possible.' },
        },
      },
      Task: {
        type: 'object',
        required: ['id', 'title', 'notes', 'status', 'group', 'nearestDeadline', 'deadlines', 'links', 'createdAt', 'updatedAt', 'completedAt'],
        properties: {
          id: { type: 'string', description: 'Use this in `/tasks/{id}`.' },
          title: { type: 'string' },
          notes: { type: 'string', description: 'Plain text. Empty when there are none.' },
          status: ref('Status'),
          group: {
            type: 'string',
            enum: GROUPS,
            description: 'Where the task is filed today, from its status and nearest deadline. Read-only.',
          },
          nearestDeadline: {
            description: 'The deadline the task is filed by, or null if it has none. Read-only.',
            oneOf: [
              { type: 'null' },
              {
                type: 'object',
                required: ['date', 'label', 'daysFromToday', 'relative'],
                properties: {
                  date: { type: 'string', format: 'date' },
                  label: { type: 'string' },
                  daysFromToday: { type: 'integer', description: 'Negative when the deadline has passed.' },
                  relative: { type: 'string', description: 'In words: "today", "tomorrow", "in 6 days", "2 days overdue".' },
                },
              },
            ],
          },
          deadlines: { type: 'array', items: ref('Deadline') },
          links: { type: 'array', items: ref('Link') },
          createdAt: { type: 'string', format: 'date-time', description: 'Set by the server.' },
          updatedAt: { type: 'string', format: 'date-time', description: 'Set by the server on every change.' },
          completedAt: {
            type: ['string', 'null'],
            format: 'date-time',
            description: 'When the status became `Done`; null while the task is open.',
          },
        },
      },
      NewTask: {
        type: 'object',
        required: ['title'],
        additionalProperties: false,
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 500 },
          notes: { type: 'string', maxLength: 20000, description: 'Plain text.' },
          status: { ...ref('Status'), description: 'Defaults to `To do`.' },
          deadlines: { type: 'array', maxItems: 50, items: ref('NewDeadline') },
          links: { type: 'array', maxItems: 50, items: ref('NewLink') },
        },
      },
      TaskChanges: {
        type: 'object',
        minProperties: 1,
        additionalProperties: false,
        description: 'Any subset of the editable fields.',
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 500 },
          notes: { type: 'string', maxLength: 20000, description: 'Plain text. Send "" to clear.' },
          status: ref('Status'),
          deadlines: {
            type: 'array',
            maxItems: 50,
            items: ref('NewDeadline'),
            description: 'Replaces the whole list. Send [] to remove all deadlines.',
          },
          links: {
            type: 'array',
            maxItems: 50,
            items: ref('NewLink'),
            description: 'Replaces the whole list, in the order given. Send [] to remove all links.',
          },
        },
      },
      TaskList: {
        type: 'object',
        required: ['today', 'timeZone', 'count', 'tasks'],
        properties: {
          today: { type: 'string', format: 'date', description: `The current day in ${TIME_ZONE}; groups and "overdue" are relative to it.` },
          timeZone: { type: 'string', const: TIME_ZONE },
          count: { type: 'integer', description: 'How many tasks matched.' },
          tasks: { type: 'array', items: ref('Task') },
        },
      },
      Error: {
        type: 'object',
        required: ['error'],
        properties: {
          error: {
            type: 'object',
            required: ['code', 'message'],
            properties: {
              code: {
                type: 'string',
                description: 'Stable identifier: invalid_request, unauthorized, forbidden, not_found, method_not_allowed, conflict, too_many_attempts, upstream_error, upstream_unavailable, internal.',
              },
              message: { type: 'string', description: 'What went wrong, in plain words.' },
            },
          },
        },
      },
    },
  },
}

export const openapiJson = () => `${JSON.stringify(openapi, null, 2)}\n`
