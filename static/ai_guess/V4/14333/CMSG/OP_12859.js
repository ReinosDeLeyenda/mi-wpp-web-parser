window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_12859", {
  opcode: "OP_12859",
  guessedName: "CMSG_PLAY_DANCE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk int32 1", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk int32 2", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_PLAY_DANCE [12859 / 0x323B] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
