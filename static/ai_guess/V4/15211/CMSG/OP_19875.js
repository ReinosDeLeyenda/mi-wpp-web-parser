window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_19875", {
  opcode: "OP_19875",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  return [["Empty Release", "0 bytes"]];
})();
    if (!fields) return null;
    return { title: "CMSG_LOOT_RELEASE_EMPTY [19875 / 0x4DA3] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});