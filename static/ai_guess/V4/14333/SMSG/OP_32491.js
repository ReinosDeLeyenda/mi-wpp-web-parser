window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_32491", {
  opcode: "OP_32491",
  guessedName: "SMSG_RECEIVED_MAIL",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Time left", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    return {
      title: "SMSG_RECEIVED_MAIL [32491 / 0x7EEB] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
