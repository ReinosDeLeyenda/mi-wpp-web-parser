window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_11798", {
  opcode: "OP_11798",
  guessedName: "SMSG_AVAILABLE_VOICE_CHANNEL",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Group GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["Channel Type", ${bytes[off]}]); off += 1;
    let sEnd_12 = off; while (sEnd_12 < bytes.length && bytes[sEnd_12] !== 0) sEnd_12++;
    if (sEnd_13 >= bytes.length) return null;
    fields.push(["Channel Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_14))]); off = sEnd_14 + 1;
    const fg_15 = readFullGuid(bytes, off); if (!fg_15) return null;
    fields.push(["Player GUID", fg_16.formatted]); off = fg_16.offset;
    return {
      title: "SMSG_AVAILABLE_VOICE_CHANNEL [11798 / 0x2E16] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
