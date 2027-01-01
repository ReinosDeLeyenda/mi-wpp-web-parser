window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_2154", {
  opcode: "OP_2154",
  guessedName: "CMSG_BATTLEMASTER_JOIN_ARENA",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_BATTLEMASTER_JOIN_ARENA [2154 / 0x086A] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
