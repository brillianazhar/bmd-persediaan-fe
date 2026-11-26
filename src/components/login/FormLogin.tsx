"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Button,
  FieldError,
  Input,
  InputGroup,
  Label,
  TextField,
} from "@heroui/react";
import * as react from "react";
import { Eye, EyeOff, Lock, UserRound } from "lucide-react";

const FormLogin = () => {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function masuk(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setErr("");
    const r = await signIn("credentials", {
      username,
      password,
      redirect: false,
    });
    setPending(false);
    if (r?.error) {
      setErr(
        r.error === "TERKUNCI"
          ? "Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit."
          : r.error === "SERVER"
            ? "Server tidak dapat membaca data akun. Hubungi admin."
            : "Username atau password salah.",
      );
      return;
    }
    router.replace("/dashboard");
  }
  return (
    <section className="flex items-end justify-center p-8">
      <form onSubmit={masuk} className="w-full max-w-sm space-y-4">
        <div>
          <h2 className="text-2xl font-semibold">Login</h2>
          <p className="mt-1 text-muted text-sm">
            Login menggunakan username dan password dari admin.
          </p>
        </div>
        {err && (
          <p
            role="alert"
            className="rounded-lg border border-danger p-3 text-sm text-danger"
          >
            {err}
          </p>
        )}
        <div className="flex flex-col gap-y-5">
          <TextField
            fullWidth
            isRequired
            name="username"
            value={username}
            onChange={setUsername}
          >
            {/* <Label className="text-sm">Username</Label> */}
            <InputGroup fullWidth className="shadow-none">
              <InputGroup.Prefix>
                <UserRound className="size-4" />
              </InputGroup.Prefix>
              <InputGroup.Input
                aria-label="input-username"
                placeholder="Username"
              />
            </InputGroup>
          </TextField>
          <TextField
            fullWidth
            isRequired
            name="password"
            value={password}
            onChange={setPassword}
          >
            {/* <Label className="text-xs">Password</Label> */}
            <InputGroup fullWidth className="shadow-none">
              <InputGroup.Prefix>
                <Lock className="size-4" />
              </InputGroup.Prefix>
              <InputGroup.Input
                aria-label="input-password"
                placeholder="Enter password"
                type={showPassword ? "text" : "password"}
              />
              <InputGroup.Suffix>
                <Button
                  isIconOnly
                  aria-label={showPassword ? "Hide Password" : "Show Password"}
                  size="sm"
                  variant="ghost"
                  onPress={() => setShowPassword((state) => !state)}
                >
                  {showPassword ? (
                    <EyeOff className="size-4 text-muted" />
                  ) : (
                    <Eye className="size-4 text-muted" />
                  )}
                </Button>
              </InputGroup.Suffix>
            </InputGroup>
            <FieldError>asdasd</FieldError>
          </TextField>
          <Button
            type="submit"
            variant="primary"
            // size="lg"
            className="w-full rounded-xl h-10 mt-10"
            isPending={pending}
          >
            Masuk
          </Button>
        </div>
      </form>
    </section>
  );
};

export default FormLogin;
