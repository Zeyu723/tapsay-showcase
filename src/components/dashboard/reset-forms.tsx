"use client";

import { useActionState } from "react";
import { requestPasswordReset, setNewPassword } from "@/app/dashboard/actions";
import { Field, inputClass, StateMessage, SubmitButton } from "./ui";

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, {});
  if (state.ok) return <p role="status" className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{state.message}</p>;
  return (
    <form action={action} className="mt-6 space-y-4">
      <Field label="登录邮箱">
        <input name="email" type="email" autoComplete="email" required className={inputClass} />
      </Field>
      <StateMessage state={state} />
      <SubmitButton pendingText="发送中…">发送重设邮件</SubmitButton>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action] = useActionState(setNewPassword, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      <Field label="新密码" hint="至少 10 位">
        <input name="next" type="password" autoComplete="new-password" minLength={10} required className={inputClass} />
      </Field>
      <Field label="再输入一次">
        <input name="confirm" type="password" autoComplete="new-password" minLength={10} required className={inputClass} />
      </Field>
      <StateMessage state={state} />
      <SubmitButton pendingText="保存中…">保存新密码</SubmitButton>
    </form>
  );
}
