window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_686", {
  opcode: "OP_686",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Mask / Value", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_SET_ACTIONBAR_TOGGLES [686 / 0x02AE] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});