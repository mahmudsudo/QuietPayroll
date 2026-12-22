import type { NextRequest } from "next/server";

const RELAYER_URL = process.env.RELAYER_URL ?? "https://relayer.testnet.zama.org";
const RELAYER_API_KEY = process.env.RELAYER_API_KEY;
const HOP_BY_HOP = new Set(["connection","keep-alive","proxy-authenticate","proxy-authorization","te","trailer","transfer-encoding","upgrade"]);
const REQUEST_ALLOW = new Set(["content-type","accept","content-length"]);
const RESPONSE_DROP = new Set([...HOP_BY_HOP,"content-encoding","content-length"]);
const SAFE_SEGMENT = /^[a-zA-Z0-9._-]+$/;

async function proxy(req: NextRequest, path: string[]) {
  for (const segment of path) {
    if (!SAFE_SEGMENT.test(segment) || segment === "." || segment === "..") {
      return Response.json({ error: "Invalid path" }, { status: 400 });
    }
  }
  const url = new URL(path.join("/"), RELAYER_URL + "/");
  url.search = req.nextUrl.search;
  const headers = new Headers();
  for (const [key,value] of req.headers) {
    const name=key.toLowerCase();
    if(REQUEST_ALLOW.has(name)||name.startsWith("x-zama-sdk-"))headers.set(key,value);
  }
  if(RELAYER_API_KEY)headers.set("x-api-key",RELAYER_API_KEY);
  try {
    const response=await fetch(url,{method:req.method,headers,body:req.body,signal:AbortSignal.timeout(30_000),// @ts-expect-error Node fetch streaming
      duplex:"half"});
    const out=new Headers();
    for(const [key,value] of response.headers)if(!RESPONSE_DROP.has(key.toLowerCase()))out.set(key,value);
    return new Response(response.body,{status:response.status,headers:out});
  } catch(error) {
    console.error("[zama-relayer-proxy]",url.toString(),error);
    return Response.json({error:"Zama relayer unavailable"},{status:503});
  }
}
export async function GET(req:NextRequest,{params}:{params:Promise<{path:string[]}>}){return proxy(req,(await params).path);}
export async function POST(req:NextRequest,{params}:{params:Promise<{path:string[]}>}){return proxy(req,(await params).path);}
export async function PUT(req:NextRequest,{params}:{params:Promise<{path:string[]}>}){return proxy(req,(await params).path);}
export async function PATCH(req:NextRequest,{params}:{params:Promise<{path:string[]}>}){return proxy(req,(await params).path);}
export async function DELETE(req:NextRequest,{params}:{params:Promise<{path:string[]}>}){return proxy(req,(await params).path);}
