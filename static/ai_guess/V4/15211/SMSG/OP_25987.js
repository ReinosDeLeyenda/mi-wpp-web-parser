window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_25987", {
  opcode: "OP_25987",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  return [["Payload Size", `${bytes.length} bytes`]];
})();
    if (!fields) return null;
    return { title: "SMSG_INITIAL_ACHIEVEMENTS [25987 / 0x6583] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});