"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  after,
  history,
  newPayment,
  tills,
  type Choice,
  type PayState,
  type Payment,
  type PhoneView,
  type SimMarket,
  type Step,
  type Till,
} from "@/lib/simulation";

// The payment a visitor makes on the first screen follows them down the page.
// Everything that shows it reads the same record from here.
type Visit = {
  market: SimMarket;
  till: Till;
  payment: Payment;
  choice: Choice | null;
  steps: Step[];
  state: PayState;
  phone: PhoneView;
  choose: (choice: Choice) => void;
  setMarket: (market: SimMarket) => void;
  again: () => void;
};

const VisitContext = createContext<Visit | null>(null);

export function useVisit() {
  const visit = useContext(VisitContext);
  if (!visit) throw new Error("VisitProvider missing");
  return visit;
}

export function VisitProvider({ children }: { children: ReactNode }) {
  const [market, choosePlace] = useState<SimMarket>("ghana");
  const [choice, setChoice] = useState<Choice | null>(null);
  const [seconds, setSeconds] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const payment = useMemo(() => newPayment(market), [market]);

  const stop = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);
  useEffect(() => stop, [stop]);

  const start = useCallback(
    (of: Payment, next: Choice) => {
      stop();
      setChoice(next);
      setSeconds(0);
      const marks = [...new Set(after(of, next).map((step) => step.at))];
      timers.current = marks
        .filter((at) => at > 0)
        .map((at) => setTimeout(() => setSeconds(at), at * 1000));
    },
    [stop],
  );

  const value = useMemo<Visit>(() => {
    const steps = history(payment, choice, seconds);
    const views = steps.filter((step) => step.phone);
    return {
      market,
      till: tills[market],
      payment,
      choice,
      steps,
      state: steps[steps.length - 1].state,
      phone: views[views.length - 1].phone!,
      choose: (next) => start(payment, next),
      setMarket: (next) => {
        choosePlace(next);
        // The same answer in another market is a new payment.
        if (choice) start(newPayment(next), choice);
      },
      again: () => {
        stop();
        setChoice(null);
        setSeconds(0);
      },
    };
  }, [market, payment, choice, seconds, start, stop]);

  return (
    <VisitContext.Provider value={value}>{children}</VisitContext.Provider>
  );
}
