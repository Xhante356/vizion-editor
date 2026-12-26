import { NextResponse } from 'next/server';
import { readStorage, writeStorage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

type ContentData = Record<string, Record<string, string>>;

/**
 * GET /api/admin/content
 * Returns the current saved content configuration
 */
export async function GET() {
  try {
    const content = await readStorage<ContentData>('content', { en: {} });
    return NextResponse.json(content);
  } catch (error) {
    console.error('[Content API] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load content' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/content
 * Saves the content configuration
 */
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const content = body.content;

    if (!content || typeof content !== 'object') {
      return NextResponse.json(
        { error: 'Invalid content data' },
        { status: 400 }
      );
    }

    await writeStorage('content', content);

    return NextResponse.json({
      success: true,
      message: 'Content saved successfully',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('[Content API] PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to save content' },
      { status: 500 }
    );
  }
}
