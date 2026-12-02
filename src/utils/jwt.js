export const sendTokenCookie = (
  res,
  token,
) => {
  const isProduction =
    typeof globalThis !== 'undefined' && globalThis.process?.env?.NODE_ENV
      ? globalThis.process.env.NODE_ENV === 'production'
      : Boolean(import.meta.env?.PROD);

  res.cookie(
    'auth_token',
    token,
    {
      httpOnly: true,

      secure:
        isProduction,

      sameSite:
        isProduction
          ? 'none'
          : 'lax',

      path: '/',

      maxAge:
        7 *
        24 *
        60 *
        60 *
        1000,
    },
  );
};