window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_9834", {
  opcode: "OP_9834",
  guessedName: "CMSG_TUTORIAL_FLAG",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Flag", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_TUTORIAL_FLAG [9834 / 0x266A] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
