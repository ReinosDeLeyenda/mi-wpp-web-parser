window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_17809", {
  opcode: "OP_17809",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  return [["Empty Status", "0 bytes"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_STATUS_EMPTY [17809 / 0x4591] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});