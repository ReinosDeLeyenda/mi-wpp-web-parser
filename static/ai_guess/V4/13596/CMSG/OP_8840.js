window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_8840", {
  opcode: "OP_8840",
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
      title: "CMSG_PLAY_DANCE [8840 / 0x2288] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
