package music.ninelives;

import java.nio.file.*;
import org.eclipse.swt.SWT;
import org.eclipse.swt.browser.*;
import org.eclipse.swt.graphics.Image;
import org.eclipse.swt.layout.FillLayout;
import org.eclipse.swt.widgets.*;

final class AppWindow {
  private final Display display;
  private final String origin;
  private final String title;

  AppWindow(Display display, String origin) {
    this.display = display;
    this.origin = origin;
    title = "ninelives";
  }

  static void run(NineLives app) {
    var data = Path.of(System.getenv().getOrDefault("LOCALAPPDATA", System.getProperty("user.home")),
        "ninelives", "WebView");
    System.setProperty("org.eclipse.swt.browser.EdgeDataDir", data.toString());
    Display.setAppName("ninelives");
    var display = new Display();
    try {
      var window = new AppWindow(display, app.origin);
      var main = window.create(null);
      var icon = new Image(display, app.service.root.resolve("NineLives.ico").toString());
      main.getShell().setImage(icon);
      main.setUrl(app.origin + "/");
      while (!main.isDisposed()) {
        if (!display.readAndDispatch()) display.sleep();
      }
      icon.dispose();
    } catch (RuntimeException | LinkageError | org.eclipse.swt.SWTError e) {
      var message = new MessageBox(new Shell(display), SWT.ICON_ERROR | SWT.OK);
      message.setText("ninelives");
      message.setMessage("无法启动应用窗口，请检查 Microsoft Edge WebView2 运行时。\n" + e);
      message.open();
    } finally {
      display.dispose();
    }
  }

  Browser create(Shell parent) {
    Shell window = parent == null ? new Shell(display) : new Shell(parent, SWT.SHELL_TRIM);
    window.setText(title);
    window.setLayout(new FillLayout());
    window.setMinimumSize(900, 600);
    var area = (parent == null ? display.getPrimaryMonitor() : parent.getMonitor()).getClientArea();
    int width = Math.min(area.width, parent == null ? 1480 : 1100);
    int height = Math.min(area.height, parent == null ? 940 : 800);
    window.setBounds(area.x + (area.width-width)/2, area.y + (area.height-height)/2, width, height);
    if (parent != null) window.setImage(parent.getImage());
    var view = new Browser(window, SWT.EDGE);
    view.addLocationListener(LocationListener.changingAdapter(event ->
        event.doit = event.location.startsWith(origin + "/") || event.location.equals("about:blank")));
    // Give each score editor and audit page its own native child window.
    new BrowserFunction(view, "openNineLivesWindow") {
      @Override
      public Object function(Object[] args) {
        if (args.length == 1 && args[0] instanceof String url && url.startsWith(origin + "/")) {
          display.asyncExec(() -> {
            if (!window.isDisposed()) create(window).setUrl(url);
          });
        }
        return null;
      }
    };
    view.addProgressListener(ProgressListener.completedAdapter(event -> view.execute("""
        if (!window.nineLivesLinks) {
          window.nineLivesLinks = true;
          document.addEventListener('click', e => {
            const link = e.target.closest('a[target="_blank"]');
            if (!link) return;
            e.preventDefault();
            window.openNineLivesWindow(link.href);
          }, true);
        }
        """)));
    view.addOpenWindowListener(event -> event.required = true);
    view.addCloseWindowListener(event -> window.close());
    window.open();
    return view;
  }
}
