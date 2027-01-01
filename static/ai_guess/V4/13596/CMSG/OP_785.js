window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_785", {
  opcode: "OP_785",
  guessedName: "CMSG_BATTLEMASTER_JOIN_ARENA",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_BATTLEMASTER_JOIN_ARENA [785 / 0x0311] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
