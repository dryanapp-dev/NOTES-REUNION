import { Redis } from "@upstash/redis";
import { promises as fs } from "fs";
import path from "path";

export interface MeetingRecord {
  key: string; // `${platform}:${nativeId}`
  platform: string;
  nativeId: string;
  url: string;
  title: string;
  language: string;
  createdAt: string;
}

let client: Redis | null = null;
function redis(): Redis | null {
  if (client) return client;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    if (process.env.VERCEL) throw new Error("Base Redis non configurée (KV_REST_API_URL / KV_REST_API_TOKEN)");
    return null; // en local : stockage dans un fichier
  }
  client = new Redis({ url, token });
  return client;
}

// --- Stockage fichier pour le test en local (.data/meetings.json) ---
const FILE = path.join(process.cwd(), ".data", "meetings.json");
async function readFile(): Promise<Record<string, MeetingRecord>> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return {};
  }
}
async function writeFile(data: Record<string, MeetingRecord>) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(data, null, 2));
}

const INDEX = "meetings";
const rec = (key: string) => `meeting:${key}`;

export async function saveMeeting(m: MeetingRecord) {
  const r = redis();
  if (!r) {
    const data = await readFile();
    data[m.key] = m;
    return writeFile(data);
  }
  await r.set(rec(m.key), m);
  await r.zadd(INDEX, { score: Date.parse(m.createdAt), member: m.key });
}

export async function getMeeting(key: string): Promise<MeetingRecord | null> {
  const r = redis();
  if (!r) return (await readFile())[key] ?? null;
  return (await r.get<MeetingRecord>(rec(key))) ?? null;
}

export async function listMeetings(limit = 50): Promise<MeetingRecord[]> {
  const r = redis();
  if (!r) {
    return Object.values(await readFile())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }
  const keys = await r.zrange<string[]>(INDEX, 0, limit - 1, { rev: true });
  if (!keys.length) return [];
  const items = await r.mget<(MeetingRecord | null)[]>(...keys.map(rec));
  return items.filter((x): x is MeetingRecord => !!x);
}
