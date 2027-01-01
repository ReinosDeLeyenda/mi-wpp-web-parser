window.WPP_AI_GUESS.register("V4", "13914", "SMSG", "OP_14911", {
  opcode: "OP_14911",
  guessedName: "SMSG_GROUP_UNINVITE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Reason", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_GROUP_UNINVITE [14911 / 0x3A3F] (V4 / Build 13914 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
