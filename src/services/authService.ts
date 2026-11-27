import { setToken } from "../utils/storage";

export async function signIn(_email: string, _password: string): Promise<void> {
  setToken("demo-token-123");
}

export async function signUp(
  _name: string,
  _email: string,
  _password: string
): Promise<void> {
  setToken("demo-token-123");
}

export async function signInWithGithub(_username: string): Promise<void> {
  setToken("demo-github-token-123");
}