import { Redis } from "@upstash/redis";

export interface MeetingRecord {
  key: string; // `${platform}:${nativeId}`
  platform: string;
  nativeId: string;
  url: string;
  title: string;
  language: string;
  createdAt: string;
  summary?: string;
  summaryAt?: string;
}

let client: Redis | null = null;
function redis(): Redis {
  if (client) return client;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Base Redis non configurée (KV_REST_API_URL / KV_REST_API_TOKEN)");
  client = new Redis({ url, token });
  return client;
}

const INDEX = "meetings";
const rec = (key: string) => `meeting:${key}`;

export async function saveMeeting(m: MeetingRecord) {
  const r = redis();
  await r.set(rec(m.key), m);
  await r.zadd(INDEX, { score: Date.parse(m.createdAt), member: m.key });
}

export async function getMeeting(key: string): Promise<MeetingRecord | null> {
  return (await redis().get<MeetingRecord>(rec(key))) ?? null;
}

export async function listMeetings(limit = 50): Promise<MeetingRecord[]> {
  const r = redis();
  const keys = await r.zrange<string[]>(INDEX, 0, limit - 1, { rev: true });
  if (!keys.length) return [];
  const items = await r.mget<(MeetingRecord | null)[]>(...keys.map(rec));
  return items.filter((x): x is MeetingRecord => !!x);
}

export async function deleteMeeting(key: string) {
  const r = redis();
  await r.del(rec(key));
  await r.zrem(INDEX, key);
}
