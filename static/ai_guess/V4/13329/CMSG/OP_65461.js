window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_65461", {
  opcode: "OP_65461",
  guessedName: "CMSG_BATTLEMASTER_JOIN_ARENA",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_BATTLEMASTER_JOIN_ARENA [65461 / 0xFFB5] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
