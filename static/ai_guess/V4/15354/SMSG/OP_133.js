window.WPP_AI_GUESS.register("V4", "15354", "SMSG", "OP_133", {
  opcode: "OP_133",
  guessedName: "SMSG_PONG",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Ping", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_PONG [133 / 0x0085] (V4 / Build 15354 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
