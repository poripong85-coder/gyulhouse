/** 사용자에게 그대로 보여줄 수 있는 오류. API는 status로 응답한다. */
export class AppError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}

export class LoginRequiredError extends AppError {
  constructor(message = "로그인이 필요해요.") {
    super(message, 401);
  }
}

/** 없는 글이거나 내 글이 아닐 때. 둘을 구분해 알려주지 않는다. */
export class NotFoundError extends AppError {
  constructor(message = "찾을 수 없는 글이에요. 이미 지워졌을 수 있어요.") {
    super(message, 404);
  }
}
