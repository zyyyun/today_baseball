import { NextRequest, NextResponse } from 'next/server';

interface MergeRequest {
  action: 'merge' | 'separate';
  existingProvider: string;
  newProvider: string;
  email: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: MergeRequest = await request.json();
    const { action, existingProvider, newProvider, email } = body;

    // Validate request body
    if (!action || !existingProvider || !newProvider || !email) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate action
    if (action !== 'merge' && action !== 'separate') {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      );
    }

    // Check for authenticated user (httpOnly cookie)
    const accessToken = request.cookies.get('access_token')?.value;
    if (!accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    if (action === 'merge') {
      // 계정 연동: newProvider를 existingProvider의 linkedProviders에 추가
      // v1.0: localStorage 기반 (클라이언트에서 처리)
      // 향후: 백엔드 DB에 linkedProviders 저장

      const response = NextResponse.json(
        { success: true, message: 'Accounts merged successfully' },
        { status: 200 }
      );

      // Note: 실제 linkedProviders 업데이트는 AuthContext에서
      // /api/auth/user 호출을 통해 클라이언트에서 처리됨

      return response;
    } else if (action === 'separate') {
      // 새 계정 생성: 기존 계정과 분리
      // v1.0: 클라이언트에서 처리 (새 세션 생성)

      const response = NextResponse.json(
        { success: true, message: 'New account created successfully' },
        { status: 200 }
      );

      return response;
    }

    return NextResponse.json(
      { error: 'Unexpected error' },
      { status: 500 }
    );
  } catch (error) {
    console.error('Merge error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
