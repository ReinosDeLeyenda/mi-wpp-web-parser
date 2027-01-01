window.WPP_AI_GUESS.register("V5", "17898", "SMSG", "OP_5553", {
  opcode: "OP_5553",
  guessedName: "SMSG_PONG",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Ping", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_PONG [5553 / 0x15B1] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
