import Pembelian from "@/components/pembelian/Pembelian";
import Pembelian2 from "@/components/pembelian/Pembelian2";

const page = () => {
  return (
    <>
      {/* <Pembelian /> */}
      <div className="w-full h-full min-w-0 min-h-0 flex flex-col gap-y-6 p-5">
        <Pembelian2 />
      </div>
    </>
  );
};

export default page;
