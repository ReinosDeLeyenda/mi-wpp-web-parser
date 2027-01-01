window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_8728", {
  opcode: "OP_8728",
  guessedName: "CMSG_CLEAR_RAID_MARKER",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["MarkerId", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_CLEAR_RAID_MARKER [8728 / 0x2218] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
