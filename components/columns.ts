const left = "lg:float-left lg:w-[calc((100%-3rem)*7/12)]";
const right = "lg:float-right lg:clear-right lg:w-[calc((100%-3rem)*5/12)]";

/**
 * The overview's two columns on a laptop, in a `flow-root`. Each fills up on its own, however long the other is,
 * and the page keeps the order a phone shows it in: month, day, types, limits. A float can't start above the one
 * before it, so the month gives up 24rem of its height and the types take that as margin. Without it the limits
 * would wait for the end of the calendar.
 */
export const columns = {
  month: `${left} lg:-mb-96`,
  day: right,
  types: `mt-8 max-lg:empty:hidden ${left} lg:clear-left lg:mt-[26.5rem]`,
  limits: `mt-8 ${right} lg:mt-10`,
};
