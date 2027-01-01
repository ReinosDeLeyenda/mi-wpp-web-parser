window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_12816", {
  opcode: "OP_12816",
  guessedName: "CMSG_UNLEARN_SPECIALIZATION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["SpecIndex", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_UNLEARN_SPECIALIZATION [12816 / 0x3210] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
