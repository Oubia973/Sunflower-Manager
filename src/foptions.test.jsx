import React, { act } from "react";
import { createRoot } from "react-dom/client";
import ModalOptions from "./foptions";
import { createOptionHandlers } from "./handlers/optionHandlers";

test("older options expose a Pig level and commit it without changing other animals", async () => {
  const previousActFlag = global.IS_REACT_ACT_ENVIRONMENT;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div"), root = createRoot(host);
  document.body.appendChild(host);
  const dataSet = { options: { animalLvl: { Chicken: 7, Cow: 8, Sheep: 9 }, notifList: [] } };
  const saved = jest.fn();
  const { handleOptionChange } = createOptionHandlers(dataSet, saved, jest.fn());
  try {
    await act(async () => root.render(<ModalOptions dataSet={dataSet.options} onOptionChange={handleOptionChange} onClose={jest.fn()} />));
    const input = host.querySelector('[name="animalLvl_Pig"]');
    expect(input.value).toBe("5");
    expect(input.min).toBe("1");
    expect(input.max).toBe("15");
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "12");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => input.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    expect(dataSet.options.animalLvl).toEqual({ Chicken: 7, Cow: 8, Sheep: 9, Pig: 12 });
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({ animalLvl: expect.objectContaining({ Pig: 12 }) }));
  } finally {
    await act(async () => root.unmount());
    host.remove();
    global.IS_REACT_ACT_ENVIRONMENT = previousActFlag;
  }
});
