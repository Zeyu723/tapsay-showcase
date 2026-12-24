"use client";

import { useActionState } from "react";
import { changePassword } from "@/app/dashboard/actions";
import { Field, inputClass, StateMessage, SubmitButton } from "./ui";

export function PasswordForm() {
  const [state, action] = useActionState(changePassword, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      <Field label="旧密码">
        <input name="current" type="password" autoComplete="current-password" required className={inputClass} />
      </Field>
      <Field label="新密码" hint="至少 10 位">
        <input name="next" type="password" autoComplete="new-password" required minLength={10} className={inputClass} />
      </Field>
      <Field label="再输入一次新密码">
        <input name="confirm" type="password" autoComplete="new-password" required minLength={10} className={inputClass} />
      </Field>
      <StateMessage state={state} />
      <SubmitButton>修改密码</SubmitButton>
    </form>
  );
}
