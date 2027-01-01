window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_14976", {
  opcode: "OP_14976",
  guessedName: "CMSG_GROUP_CHANGE_SUB_GROUP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    let sEnd_8 = off; while (sEnd_8 < bytes.length && bytes[sEnd_8] !== 0) sEnd_8++;
    if (sEnd_9 >= bytes.length) return null;
    fields.push(["Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_10))]); off = sEnd_10 + 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Group", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_GROUP_CHANGE_SUB_GROUP [14976 / 0x3A80] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
