window.WPP_AI_GUESS.register("V5", "18291", "CMSG", "OP_722", {
  opcode: "OP_722",
  guessedName: "CMSG_BATTLEMASTER_JOIN_ARENA",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_BATTLEMASTER_JOIN_ARENA [722 / 0x02D2] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
