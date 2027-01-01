window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_11141", {
  opcode: "OP_11141",
  guessedName: "CMSG_CLEAR_RAID_MARKER",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["MarkerId", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_CLEAR_RAID_MARKER [11141 / 0x2B85] (V4 / Build 15211 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
