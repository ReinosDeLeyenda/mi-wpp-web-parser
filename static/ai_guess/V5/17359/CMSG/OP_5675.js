window.WPP_AI_GUESS.register("V5", "17359", "CMSG", "OP_5675", {
  opcode: "OP_5675",
  guessedName: "CMSG_UNKNOWN_5675",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk Byte", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_UNKNOWN_5675 [5675 / 0x162B] (V5 / Build 17359 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
