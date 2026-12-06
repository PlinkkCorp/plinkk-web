const reservedNames = new Set([
  "a",
  "about",
  "api",
  "canvaanimation",
  "cgv",
  "click",
  "cookies",
  "css",
  "dashboard",
  "docs",
  "features",
  "images",
  "legal",
  "login",
  "logout",
  "og",
  "p",
  "partners",
  "patch-notes",
  "patchnotes",
  "pricing",
  "privacy",
  "r",
  "register",
  "terms",
  "totp",
  "users",
]);

export function match(username: string): boolean {
  return (
    /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(username) &&
    !reservedNames.has(username.toLowerCase())
  );
}
