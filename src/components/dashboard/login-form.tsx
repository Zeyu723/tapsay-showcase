"use client";

import { useActionState } from "react";
import { signIn } from "@/app/dashboard/actions";
import { Field, inputClass, StateMessage, SubmitButton } from "./ui";

export function LoginForm() {
  const [state, action] = useActionState(signIn, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      <Field label="邮箱">
        <input name="email" type="email" autoComplete="email" required className={inputClass} />
      </Field>
      <Field label="密码">
        <input name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </Field>
      <StateMessage state={state} />
      <SubmitButton pendingText="登录中…">登录</SubmitButton>
    </form>
  );
}
