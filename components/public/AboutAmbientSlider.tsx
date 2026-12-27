import Image from "@/components/AppImage";

const DINING_ROOM_IMAGE =
  "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1600&q=80";
const TRADITION_IMAGE =
  "https://images.unsplash.com/photo-1551218808-94e220e084d2?auto=format&fit=crop&w=1000&q=80";

export function AboutAmbientSlider({
  mainImageUrl,
  detailImageUrl,
}: {
  mainImageUrl?: string | null;
  detailImageUrl?: string | null;
}) {
  const mainImage = mainImageUrl ?? DINING_ROOM_IMAGE;
  const detailImage = detailImageUrl ?? TRADITION_IMAGE;

  return (
    <div className="relative w-full pb-14 pl-0 sm:pb-16">
      <figure className="relative aspect-[4/5] w-[86%] overflow-hidden rounded-[14px] border border-luxury-gold/20 bg-[#2c1d13]">
        <Image
          src={mainImage}
          alt="Außenansicht der Pizzeria Adria"
          fill
          className="object-cover"
          sizes="(min-width: 1024px) 42vw, 86vw"
          priority
        />
      </figure>
      <figure className="absolute right-0 bottom-0 z-10 w-[46%] -rotate-[4deg] overflow-hidden rounded-[10px] border-[6px] border-luxury-ivory shadow-[0_24px_50px_-20px_rgba(0,0,0,0.7)] transition-transform duration-700 hover:rotate-0">
        <div className="relative aspect-[4/5] w-full bg-[#2c1d13]">
          <Image
            src={detailImage}
            alt="Gastraum der Pizzeria Adria"
            fill
            className="object-cover"
            sizes="(min-width: 1024px) 24vw, 46vw"
          />
        </div>
      </figure>
      <span
        className="absolute top-7 -left-1.5 z-20 flex h-[6.5rem] w-[6.5rem] flex-col items-center justify-center rounded-full bg-[linear-gradient(135deg,#c99a5c_0%,#e6c08a_45%,#d8ad70_70%,#efd3a5_100%)] text-[#241910] shadow-[0_16px_40px_-16px_rgba(0,0,0,0.6)]"
        aria-hidden
      >
        <span className="font-luxury-sans text-[0.66rem] tracking-[0.26em] uppercase">Seit</span>
        <strong className="mt-1 font-luxury-serif text-[2rem] leading-none font-medium">2008</strong>
      </span>
    </div>
  );
}