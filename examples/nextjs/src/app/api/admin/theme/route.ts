import { NextResponse } from 'next/server';
import { readStorage, writeStorage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/theme
 * Returns the current saved theme configuration
 */
export async function GET() {
  try {
    const theme = await readStorage<Record<string, string>>('theme', {});
    return NextResponse.json(theme);
  } catch (error) {
    console.error('[Theme API] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load theme' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/theme
 * Saves the theme configuration
 */
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const theme = body.theme;

    if (!theme || typeof theme !== 'object') {
      return NextResponse.json(
        { error: 'Invalid theme data' },
        { status: 400 }
      );
    }

    await writeStorage('theme', theme);

    return NextResponse.json({
      success: true,
      message: 'Theme saved successfully',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('[Theme API] PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to save theme' },
      { status: 500 }
    );
  }
}
