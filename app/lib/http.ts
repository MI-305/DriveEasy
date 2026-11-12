import { NextResponse } from "next/server";

export const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
