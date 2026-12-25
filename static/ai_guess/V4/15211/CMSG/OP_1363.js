window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_1363", {
  opcode: "OP_1363",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Trainer GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Option ID", `${readU32(bytes, 8)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_TRAINER_LIST [1363 / 0x0553] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});