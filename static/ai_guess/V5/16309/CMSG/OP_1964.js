window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_1964", {
  opcode: "OP_1964",
  guessedName: "CMSG_TUTORIAL_FLAG",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Flag", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_TUTORIAL_FLAG [1964 / 0x07AC] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
