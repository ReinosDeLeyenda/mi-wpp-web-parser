window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3192", {
  opcode: "OP_3192",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Trainer GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Menu / Option ID", `${readU32(bytes, 8)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_TRAINER_LIST [3192 / 0x0C78] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});