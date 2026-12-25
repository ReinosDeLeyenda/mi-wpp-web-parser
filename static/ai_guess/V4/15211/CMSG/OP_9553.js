window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_9553", {
  opcode: "OP_9553",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Stand State", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "CMSG_STAND_STATE_CHANGE [9553 / 0x2551] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});