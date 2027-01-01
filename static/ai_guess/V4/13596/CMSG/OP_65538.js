window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_65538", {
  opcode: "OP_65538",
  guessedName: "CMSG_BOT_DETECTED2",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk Int32", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_BOT_DETECTED2 [65538 / 0x10002] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
