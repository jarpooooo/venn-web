// W14 Logs. 18 baris pertama dari Figma (invoice-desk, Production).

export type LogLevel = 'INFO' | 'WARN' | 'ERROR';

export type LogLine = {
    id: number;
    time: string;
    level: LogLevel;
    message: string;
};

const seed: [string, LogLevel, string][] = [
    ['14:02:11', 'INFO', 'GET /invoices 200 41ms'],
    ['14:02:12', 'INFO', 'GET /api/customers 200 18ms'],
    ['14:02:15', 'INFO', 'POST /api/invoices 201 66ms'],
    ['14:02:19', 'WARN', 'payment gateway slow, retry 1/3 (invoice 1042)'],
    ['14:02:21', 'INFO', 'GET /invoices/1042 200 38ms'],
    ['14:02:26', 'WARN', 'payment gateway slow, retry 2/3 (invoice 1042)'],
    ['14:02:31', 'ERROR', 'POST /api/payments 502 upstream timeout'],
    ['14:02:31', 'ERROR', 'payment failed for invoice 1042 after 3 retries'],
    ['14:02:33', 'INFO', 'GET /invoices 200 44ms'],
    ['14:02:40', 'ERROR', 'POST /api/payments 502 upstream timeout'],
    ['14:02:44', 'INFO', 'GET /api/customers 200 21ms'],
    ['14:02:52', 'ERROR', 'POST /api/payments 502 upstream timeout'],
    ['14:03:01', 'WARN', 'error rate 4.2% over the last 5 minutes'],
    ['14:03:05', 'INFO', 'GET /invoices 200 40ms'],
    ['14:03:12', 'ERROR', 'POST /api/payments 502 upstream timeout'],
    ['14:03:18', 'INFO', 'GET /health 200 2ms'],
    ['14:03:27', 'INFO', 'GET /api/customers 200 19ms'],
    ['14:03:35', 'ERROR', 'POST /api/payments 502 upstream timeout'],
];

export const initialLogs: LogLine[] = seed.map(
    ([time, level, message], id) => ({
        id,
        time,
        level,
        message,
    }),
);

/** Pola baris baru untuk mode Live. */
const stream: [LogLevel, string][] = [
    ['INFO', 'GET /invoices 200 42ms'],
    ['INFO', 'GET /api/customers 200 20ms'],
    ['ERROR', 'POST /api/payments 502 upstream timeout'],
    ['INFO', 'GET /health 200 2ms'],
    ['WARN', 'payment gateway slow, retry 1/3 (invoice 1051)'],
    ['INFO', 'POST /api/invoices 201 61ms'],
    ['ERROR', 'POST /api/payments 502 upstream timeout'],
    ['INFO', 'GET /invoices/1051 200 35ms'],
];

export function nextLog(prev: LogLine): LogLine {
    const [h, m, s] = prev.time.split(':').map(Number);
    const total = h * 3600 + m * 60 + s + 3 + (prev.id % 5);
    const pad = (n: number) => String(n).padStart(2, '0');
    const [level, message] = stream[(prev.id + 1) % stream.length];

    return {
        id: prev.id + 1,
        time: `${pad(Math.floor(total / 3600) % 24)}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`,
        level,
        message,
    };
}

/** Detail palsu saat baris dibuka. */
export function logDetails(line: LogLine, deploy: string) {
    const http = line.message.match(/^(GET|POST|PUT|DELETE) (\S+) (\d{3})/);

    return {
        timestamp: `2026-11-18T${line.time}.${String((line.id * 37) % 1000).padStart(3, '0')}Z`,
        level: line.level.toLowerCase(),
        deployment: deploy,
        region: 'sgp-1',
        instance: `web-${(line.id % 3) + 1}`,
        ...(http
            ? { method: http[1], path: http[2], status: Number(http[3]) }
            : {}),
        message: line.message,
    };
}
