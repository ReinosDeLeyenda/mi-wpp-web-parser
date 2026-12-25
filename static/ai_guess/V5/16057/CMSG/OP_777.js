window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_777", {
  opcode: "OP_777",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 5) return null;
  return [["Uncompressed Size", `${readU32(bytes, 0)} bytes`], ["Compressed Size", `${bytes.length - 4} bytes`]];
})();
    if (!fields) return null;
    return { title: "CMSG_COMPRESSED_CLIENT_DATA [777 / 0x0309] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});