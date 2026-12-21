package xyz.logspace.toolest;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        registerPlugin(ToolestPlugin.class);
        super.onCreate(state);
    }
}
