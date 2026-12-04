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
  Spinner,
  TextField,
} from "@heroui/react";
import * as react from "react";
import { Eye, EyeOff, Info, Lock, UserRound } from "lucide-react";
import Image from "next/image";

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

    if (r?.error) {
      setErr(
        r.error === "TERKUNCI"
          ? "Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit."
          : r.error === "SERVER"
            ? "Server tidak dapat membaca data akun. Hubungi Bagian Keuangan."
            : "Username atau password salah.",
      );
      setPending(false);
      return;
    }
    router.replace("/dashboard");
  }
  return (
    <div className="w-full h-full flex flex-col items-end justify-center gap-y-8">
      {/* <Image
        src="/2v.png"
        alt="Background Object"
        className="
          fixed
          right-10
          top-1/2
          -translate-y-1/3
          w-[450px]
          object-contain
          -z-100
        "
        width="200"
        height="200"
      /> */}
      <Image
        src="/box_img.png"
        alt="Background Object"
        className="
          fixed
          left-50
          top-1/2
          -translate-y-5/12
          w-110
          object-contain
          -z-100
        "
        width="200"
        height="200"
        loading="eager"
      />
      <div className="mr-72 lex flex-col w-1/5">
        <form
          onSubmit={masuk}
          className="w-full gap-y-10 flex flex-col items-center"
        >
          {/* <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-2xl bg-black text-white">
          F
        </div> */}
          <div className="w-full text-start flex flex-col gap-y-2">
            <h2 className="text-4xl font-semibold">Formada</h2>
            <p className="text-xs font-light text-gray-500">
              Selamat datang di sistem pengelolaan persediaan
            </p>
          </div>

          <div className="w-full flex flex-col gap-y-5">
            {err && (
              <p
                role="alert"
                className="flex gap-x-2 items-center w-full rounded-sm border border-red-100 px-3 py-2 text-sm text-danger bg-red-100"
              >
                <Info className="size-4" />
                {err}
              </p>
            )}
            <TextField
              fullWidth
              // isRequired
              id="username"
              name="username"
              value={username}
              onChange={setUsername}
            >
              <Label
                htmlFor="username"
                className="text-sm font-normal text-gray-500"
              >
                Username
              </Label>
              {/* <Label className="text-sm">Username</Label> */}
              {/* <InputGroup
              fullWidth
              className="shadow-none bg-transparent border-2 border-gray-400"
            >
              <InputGroup.Prefix>
                <UserRound className="size-4" />
              </InputGroup.Prefix>
              <InputGroup.Input
                aria-label="input-username"
                placeholder="Username"
              />
            </InputGroup> */}
              <Input
                fullWidth
                className="shadow-none bg-transparent border-2 border-gray-300 rounded-lg"
                aria-label="input-username"
                disabled={pending}
                autoComplete="off"
                // placeholder="Username"
              />
            </TextField>
            <TextField
              fullWidth
              // isRequired
              id="password"
              name="password"
              value={password}
              onChange={setPassword}
            >
              <Label
                htmlFor="password"
                className="text-sm font-normal text-gray-500"
              >
                Password
              </Label>
              <InputGroup
                fullWidth
                className="shadow-none bg-transparent border-2 border-gray-300 rounded-lg"
              >
                {/* <InputGroup.Prefix>
                <Lock className="size-4" />
              </InputGroup.Prefix> */}
                <InputGroup.Input
                  aria-label="input-password"
                  // placeholder="Password"
                  type={showPassword ? "text" : "password"}
                  disabled={pending}
                  autoComplete="off"
                />
                <InputGroup.Suffix className="pr-2">
                  <Button
                    isIconOnly
                    aria-label={
                      showPassword ? "Hide Password" : "Show Password"
                    }
                    size="sm"
                    variant="ghost"
                    onPress={() => setShowPassword((state) => !state)}
                  >
                    {showPassword ? (
                      <EyeOff className="text-muted" />
                    ) : (
                      <Eye className="text-muted" />
                    )}
                  </Button>
                </InputGroup.Suffix>
              </InputGroup>
              {/* <FieldError>asdasd</FieldError> */}
            </TextField>
          </div>
          <div className="w-full flex flex-col items-center gap-y-5">
            <Button
              type="submit"
              variant="primary"
              // size="lg"
              className="w-full rounded-lg"
              isPending={pending || !username || !password}
            >
              {pending ? <Spinner color="current" size="sm" /> : "Masuk"}
            </Button>
            <p className="text-center text-xs text-gray-400">
              Ada kendala ? silahkan hubungi Bagian Keuangan
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FormLogin;
