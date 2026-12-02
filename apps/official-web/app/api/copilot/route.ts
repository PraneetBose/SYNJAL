import { NextRequest, NextResponse } from 'next/server';
import { executeCopilotQuery, CopilotQueryRequest } from '@/../../services/intelligence/copilot/geminiCopilotService';

export async function POST(req: NextRequest) {
  try {
    const body: CopilotQueryRequest = await req.json();

    if (!body.userSession || !body.prompt) {
      return NextResponse.json({ error: 'Missing userSession or prompt' }, { status: 400 });
    }

    const response = await executeCopilotQuery(body);
    return NextResponse.json(response);
  } catch (err: any) {
    console.error('Copilot API Error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal error in JalSetu Copilot' },
      { status: 500 }
    );
  }
}
