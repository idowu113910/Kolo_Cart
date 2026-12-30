import { useState } from "react";
import { useNavigate } from "react-router-dom";
import on1 from "../assets/OnBoarding one.svg";
import on2 from "../assets/OnBoarding 2.svg";
import on3 from "../assets/OnBoarding 3.svg";

const SIGN_IN_PATH = "/login";

const slides = [
  {
    img: on1,
    title: "Shop from trusted supermarkets",
    text: "Find fresh products, great price and shop with confidence",
  },
  {
    img: on2,
    title: "Fast easy & convenient delivery or pick up",
    text: "Choose delivery or pick up that works best for you",
  },
  {
    img: on3,
    title: "Plan Today save tomorrow",
    text: "Coming soon: Smart savings to help you reach your grocery goals",
  },
];

const OnBoarding = () => {
  const [current, setCurrent] = useState(0);
  const navigate = useNavigate();

  const isLast = current === slides.length - 1;

  const handleNext = () => {
    if (isLast) navigate(SIGN_IN_PATH);
    else setCurrent((prev) => prev + 1);
  };

  const handleSkip = () => navigate(SIGN_IN_PATH);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-x-hidden pt-[min(3rem,4dvh)] pb-[max(1.5rem,env(safe-area-inset-bottom))] md:max-w-2xl lg:max-w-3xl">
      {/* Skip: top right */}
      <div className="flex justify-end px-6">
        <button
          type="button"
          onClick={handleSkip}
          className="cursor-pointer p-2 text-[16px] font-semibold text-[#2C3E50] underline"
        >
          Skip
        </button>
      </div>

      {/* Slides + dots: centred in the space between Skip and the button */}
      <div className="flex flex-1 flex-col items-center justify-center gap-[min(2.5rem,4dvh)] py-4">
        <div className="w-full overflow-hidden">
          <div
            className="flex transition-transform duration-500 ease-in-out motion-reduce:transition-none"
            style={{ transform: `translateX(-${current * 100}%)` }}
          >
            {slides.map((slide, index) => (
              <div
                key={index}
                aria-hidden={index !== current}
                className="flex w-full shrink-0 flex-col items-center justify-center text-center"
              >
                <img
                  src={slide.img}
                  alt=""
                  className="max-h-[40dvh] w-[calc(100%-2.5rem)] max-w-100 object-contain md:max-h-[45dvh] md:max-w-lg"
                />
                <div className="mt-[min(1.75rem,3.5dvh)] w-full max-w-xl px-6">
                  <h2 className="text-[clamp(1.25rem,6.5vw,1.75rem)] font-bold text-[#1A2B4C] md:text-[34px]">
                    {slide.title}
                  </h2>
                  <p className="mt-2 text-[clamp(0.875rem,4.3vw,1rem)] font-semibold text-[#2C3E50] md:text-[18px]">
                    {slide.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dots */}
        <div className="flex items-center justify-center gap-2">
          {slides.map((_, index) => (
            <span
              key={index}
              className={`h-3 w-3 rounded-full transition-colors duration-500 ${
                current === index ? "bg-[#27AE60]" : "bg-[#7F8C8D]"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Button: at the bottom, outside the centred block */}
      <div className="flex justify-center px-6">
        <button
          type="button"
          onClick={handleNext}
          className="w-full max-w-80 cursor-pointer rounded-lg bg-[#1A2B4C] p-3 text-[18px] font-semibold text-white transition-transform active:scale-95"
        >
          {isLast ? "Get Started" : "Next"}
        </button>
      </div>
    </div>
  );
};

export default OnBoarding;
