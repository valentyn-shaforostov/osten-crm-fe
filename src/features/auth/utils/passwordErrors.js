const passwordReasonMessages = {
  common_password: "Цей пароль надто поширений. Оберіть надійніший пароль.",
  invalid_length: "Пароль має містити від 12 до 128 символів.",
};

const invalidTokenReasons = new Set([
  "invalid_token",
  "expired_token",
  "token_expired",
  "token_used",
  "invalid_invitation",
  "invitation_expired",
]);

export function passwordReasonMessage(error) {
  return passwordReasonMessages[error?.code] || null;
}

export function isInvalidOneTimeToken(error) {
  return error?.status === 410 || invalidTokenReasons.has(error?.code);
}
